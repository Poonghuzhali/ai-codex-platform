import random
import string
from rest_framework import status, permissions, serializers
from rest_framework.response import Response
from rest_framework.views import APIView
from django.db.models import Count, Sum
from django.utils import timezone
from datetime import timedelta

from .models import AIRequest, AIUsageStats
from .serializers import (
    ExplainCodeSerializer,
    FindBugsSerializer,
    FixBugsSerializer,
    OptimizeCodeSerializer,
    GenerateCodeSerializer,
    ConvertCodeSerializer,
    GenerateCommentsSerializer,
    GenerateDocumentationSerializer,
    GenerateTestCasesSerializer,
    GenerateSQLQuerySerializer,
    ExplainErrorSerializer,
    DetectSecurityIssuesSerializer,
    CodeQualityScoreSerializer,
    ComplexityAnalysisSerializer,
    AICodeReviewSerializer,
    AIUsageStatsSerializer,
)
from .utils import (
    explain_code,
    find_bugs,
    fix_bugs,
    optimize_code,
    generate_code,
    generate_comments,
    generate_documentation,
    generate_test_cases,
    generate_sql_query,
    explain_error,
    detect_security_issues,
    code_quality_score,
    complexity_analysis,
    ai_code_review,
    convert_code,
)


def _estimate_tokens(text):
    return len(text) // 4 + 1


def _log_ai_request(user, request_type, input_code, output, language='', tokens=0):
    try:
        AIRequest.objects.create(
            user=user,
            request_type=request_type,
            input_code=input_code[:5000],
            output=str(output)[:5000],
            language=language,
            tokens_used=tokens,
        )
    except Exception:
        pass


def _generate_boilerplate(description, language):
    desc_lower = description.lower()
    if language == 'python':
        if 'class' in desc_lower:
            class_name = ''.join(w.capitalize() for w in desc_lower.replace('class', '').split()[:3]) or 'MyClass'
            return (
                f"class {class_name}:\n"
                f"    \"\"\"{description}.\"\"\"\n\n"
                f"    def __init__(self):\n"
                f"        pass\n\n"
                f"    def __repr__(self):\n"
                f"        return f\"{class_name}()\"\n"
            )
        elif 'api' in desc_lower or 'endpoint' in desc_lower or 'route' in desc_lower:
            return (
                "from flask import Flask, request, jsonify\n\n"
                "app = Flask(__name__)\n\n"
                f"@app.route('/api/endpoint', methods=['GET', 'POST'])\n"
                "def handle_request():\n"
                "    if request.method == 'POST':\n"
                "        data = request.get_json()\n"
                "        return jsonify({'status': 'success', 'data': data}), 201\n"
                "    return jsonify({'status': 'ok'}), 200\n\n"
                "if __name__ == '__main__':\n"
                "    app.run(debug=True)\n"
            )
        elif 'test' in desc_lower:
            return (
                "import unittest\n\n\n"
                "class TestFeature(unittest.TestCase):\n"
                "    def setUp(self):\n"
                "        pass\n\n"
                "    def test_basic(self):\n"
                "        self.assertTrue(True)\n\n"
                "    def test_edge_case(self):\n"
                "        self.assertEqual(1, 1)\n\n"
                "if __name__ == '__main__':\n"
                "    unittest.main()\n"
            )
        else:
            func_name = '_'.join(desc_lower.replace(',', '').split()[:5]) or 'my_function'
            return (
                f"def {func_name}():\n"
                f"    \"\"\"{description}.\"\"\"\n"
                f"    pass\n\n"
                f"if __name__ == '__main__':\n"
                f"    {func_name}()\n"
            )
    elif language in ('javascript', 'typescript'):
        if 'class' in desc_lower:
            class_name = ''.join(w.capitalize() for w in desc_lower.replace('class', '').split()[:3]) or 'MyClass'
            ext = ': ' if language == 'typescript' else ''
            return (
                f"class {class_name}{ext}{{\n"
                f"  constructor() {{\n\n"
                f"  }}\n\n"
                f"  toString() {{\n"
                f"    return '{class_name}';\n"
                f"  }}\n"
                f"}}\n\n"
                f"module.exports = {class_name};\n"
            )
        elif 'api' in desc_lower or 'endpoint' in desc_lower or 'route' in desc_lower:
            return (
                "const express = require('express');\n"
                "const app = express();\n\n"
                "app.use(express.json());\n\n"
                "app.get('/api/endpoint', (req, res) => {\n"
                "  res.json({ status: 'ok' });\n"
                "});\n\n"
                "app.post('/api/endpoint', (req, res) => {\n"
                "  const data = req.body;\n"
                "  res.status(201).json({ status: 'success', data });\n"
                "});\n\n"
                "app.listen(3000, () => console.log('Server running on port 3000'));\n"
            )
        else:
            func_name = '_'.join(desc_lower.replace(',', '').split()[:5]) or 'myFunction'
            return (
                f"/**\n * {description}\n */\n"
                f"function {func_name}() {{\n\n"
                f"}}\n\n"
                f"module.exports = {func_name};\n"
            )
    elif language == 'java':
        class_name = ''.join(w.capitalize() for w in desc_lower.split()[:3]) or 'MyClass'
        return (
            f"public class {class_name} {{\n\n"
            f"    public {class_name}() {{\n\n"
            f"    }}\n\n"
            f"    @Override\n"
            f"    public String toString() {{\n"
            f"        return \"{class_name}{{}}\";\n"
            f"    }}\n"
            f"}}\n"
        )
    elif language in ('c', 'cpp'):
        guard_name = '_'.join(desc_lower.replace(',', '').split()[:5]).upper() or 'MY_FUNCTION'
        if language == 'cpp':
            return (
                "#include <iostream>\n\n"
                f"class {guard_name.title().replace('_', '')} {{\n"
                "public:\n"
                f"    {guard_name.title().replace('_', '')}() {{}}\n"
                "    ~{}() {{}}\n"
                "};\n\n"
                "int main() {{\n"
                "    return 0;\n"
                "}}\n"
            )
        return (
            "#include <stdio.h>\n\n"
            f"/* {description} */\n"
            f"int main() {{\n"
            "    return 0;\n"
            "}}\n"
        )
    elif language == 'go':
        return (
            "package main\n\n"
            "import \"fmt\"\n\n"
            "func main() {\n"
            "    fmt.Println(\"Hello, World!\")\n"
            "}\n"
        )
    elif language == 'rust':
        return (
            "fn main() {\n"
            "    println!(\"Hello, world!\");\n"
            "}\n"
        )
    else:
        return f"// {description}\n// TODO: Implement\n"


class ExplainCodeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            serializer = ExplainCodeSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            code = serializer.validated_data['code']
            language = serializer.validated_data.get('language', '')
            result = explain_code(code, language or None)
            _log_ai_request(request.user, 'explain', code, str(result), language, _estimate_tokens(code))
            return Response(result, status=status.HTTP_200_OK)
        except serializers.ValidationError as e:
            return Response({'errors': e.detail}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class FindBugsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            serializer = FindBugsSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            code = serializer.validated_data['code']
            language = serializer.validated_data.get('language', '')
            result = find_bugs(code, language or None)
            _log_ai_request(request.user, 'find_bugs', code, str(result), language, _estimate_tokens(code))
            return Response(result, status=status.HTTP_200_OK)
        except serializers.ValidationError as e:
            return Response({'errors': e.detail}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class FixBugsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            serializer = FixBugsSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            code = serializer.validated_data['code']
            language = serializer.validated_data.get('language', '')
            result = fix_bugs(code, language or None)
            _log_ai_request(request.user, 'fix_bugs', code, str(result), language, _estimate_tokens(code))
            return Response(result, status=status.HTTP_200_OK)
        except serializers.ValidationError as e:
            return Response({'errors': e.detail}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class OptimizeCodeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            serializer = OptimizeCodeSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            code = serializer.validated_data['code']
            language = serializer.validated_data.get('language', '')
            result = optimize_code(code, language or None)
            _log_ai_request(request.user, 'optimize', code, str(result), language, _estimate_tokens(code))
            return Response(result, status=status.HTTP_200_OK)
        except serializers.ValidationError as e:
            return Response({'errors': e.detail}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class GenerateCodeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            serializer = GenerateCodeSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            description = serializer.validated_data['description']
            language = serializer.validated_data['language']
            result = generate_code(description, language)
            _log_ai_request(request.user, 'generate', description, str(result), language, _estimate_tokens(description))
            return Response(result, status=status.HTTP_200_OK)
        except serializers.ValidationError as e:
            return Response({'errors': e.detail}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class ConvertCodeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            serializer = ConvertCodeSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            code = serializer.validated_data['code']
            from_lang = serializer.validated_data['from_language']
            to_lang = serializer.validated_data['to_language']
            result = convert_code(code, from_lang, to_lang)
            _log_ai_request(request.user, 'convert', code, str(result), f"{from_lang}->{to_lang}", _estimate_tokens(code))
            return Response(result, status=status.HTTP_200_OK)
        except serializers.ValidationError as e:
            return Response({'errors': e.detail}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class GenerateCommentsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            serializer = GenerateCommentsSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            code = serializer.validated_data['code']
            language = serializer.validated_data.get('language', '')
            result = generate_comments(code, language or None)
            _log_ai_request(request.user, 'generate_comments', code, str(result), language, _estimate_tokens(code))
            return Response(result, status=status.HTTP_200_OK)
        except serializers.ValidationError as e:
            return Response({'errors': e.detail}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class GenerateDocumentationView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            serializer = GenerateDocumentationSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            code = serializer.validated_data['code']
            language = serializer.validated_data.get('language', '')
            result = generate_documentation(code, language or None)
            _log_ai_request(request.user, 'generate_docs', code, str(result), language, _estimate_tokens(code))
            return Response(result, status=status.HTTP_200_OK)
        except serializers.ValidationError as e:
            return Response({'errors': e.detail}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class GenerateTestCasesView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            serializer = GenerateTestCasesSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            code = serializer.validated_data['code']
            language = serializer.validated_data.get('language', '')
            result = generate_test_cases(code, language or None)
            _log_ai_request(request.user, 'generate_tests', code, str(result), language, _estimate_tokens(code))
            return Response(result, status=status.HTTP_200_OK)
        except serializers.ValidationError as e:
            return Response({'errors': e.detail}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class GenerateSQLQueryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            serializer = GenerateSQLQuerySerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            description = serializer.validated_data['description']
            result = generate_sql_query(description)
            _log_ai_request(request.user, 'generate_sql', description, str(result), 'sql', _estimate_tokens(description))
            return Response(result, status=status.HTTP_200_OK)
        except serializers.ValidationError as e:
            return Response({'errors': e.detail}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class ExplainErrorView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            serializer = ExplainErrorSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            error_message = serializer.validated_data['error_message']
            result = explain_error(error_message)
            _log_ai_request(request.user, 'explain_error', error_message, str(result), '', _estimate_tokens(error_message))
            return Response(result, status=status.HTTP_200_OK)
        except serializers.ValidationError as e:
            return Response({'errors': e.detail}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class DetectSecurityIssuesView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            serializer = DetectSecurityIssuesSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            code = serializer.validated_data['code']
            language = serializer.validated_data.get('language', '')
            result = detect_security_issues(code, language or None)
            _log_ai_request(request.user, 'security', code, str(result), language, _estimate_tokens(code))
            return Response(result, status=status.HTTP_200_OK)
        except serializers.ValidationError as e:
            return Response({'errors': e.detail}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class CodeQualityScoreView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            serializer = CodeQualityScoreSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            code = serializer.validated_data['code']
            language = serializer.validated_data.get('language', '')
            result = code_quality_score(code, language or None)
            _log_ai_request(request.user, 'quality', code, str(result), language, _estimate_tokens(code))
            return Response(result, status=status.HTTP_200_OK)
        except serializers.ValidationError as e:
            return Response({'errors': e.detail}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class ComplexityAnalysisView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            serializer = ComplexityAnalysisSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            code = serializer.validated_data['code']
            language = serializer.validated_data.get('language', '')
            result = complexity_analysis(code, language or None)
            _log_ai_request(request.user, 'complexity', code, str(result), language, _estimate_tokens(code))
            return Response(result, status=status.HTTP_200_OK)
        except serializers.ValidationError as e:
            return Response({'errors': e.detail}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class AICodeReviewView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            serializer = AICodeReviewSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            code = serializer.validated_data['code']
            language = serializer.validated_data.get('language', '')
            result = ai_code_review(code, language or None)
            _log_ai_request(request.user, 'review', code, str(result), language, _estimate_tokens(code))
            return Response(result, status=status.HTTP_200_OK)
        except serializers.ValidationError as e:
            return Response({'errors': e.detail}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class AIUsageStatsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        try:
            user = request.user
            if not user.is_staff:
                user_requests = AIRequest.objects.filter(user=user)
                total = user_requests.count()
                by_type = user_requests.values('request_type').annotate(count=Count('id')).order_by('-count')
                return Response({
                    'total_requests': total,
                    'by_type': list(by_type),
                    'recent_requests': total,
                }, status=status.HTTP_200_OK)
            today = timezone.now().date()
            daily_stats = []
            for i in range(30):
                date = today - timedelta(days=i)
                day_requests = AIRequest.objects.filter(created_at__date=date)
                daily_stats.append({
                    'date': date.isoformat(),
                    'total_requests': day_requests.count(),
                    'total_tokens': day_requests.aggregate(total=Sum('tokens_used'))['total'] or 0,
                })
            top_features = AIRequest.objects.values('request_type').annotate(
                count=Count('id')
            ).order_by('-count')[:10]
            total_all = AIRequest.objects.count()
            total_tokens_all = AIRequest.objects.aggregate(total=Sum('tokens_used'))['total'] or 0
            unique_users = AIRequest.objects.values('user').distinct().count()
            return Response({
                'daily_stats': daily_stats,
                'top_features': list(top_features),
                'total_requests': total_all,
                'total_tokens': total_tokens_all,
                'unique_users': unique_users,
            }, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
