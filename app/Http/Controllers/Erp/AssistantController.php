<?php

namespace App\Http\Controllers\Erp;

use App\Http\Controllers\Controller;
use App\Models\AssistantNode;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class AssistantController extends Controller
{
    public function index()
    {
        return Inertia::render('Erp/Assistant/Index', ['nodes' => AssistantNode::ordered()->get()]);
    }

    public function store(Request $request)
    {
        AssistantNode::create($this->validated($request));

        return back()->with('success', 'تمت الإضافة');
    }

    public function update(Request $request, int $id)
    {
        $node = AssistantNode::findOrFail($id);
        $node->update($this->validated($request, $node));

        return back()->with('success', 'تم الحفظ');
    }

    public function destroy(int $id)
    {
        $node = AssistantNode::findOrFail($id);
        AssistantNode::whereIn('id', [$node->id, ...$this->descendants($node->id)])->delete();

        return back()->with('success', 'تم الحذف');
    }

    private function validated(Request $request, ?AssistantNode $node = null): array
    {
        $blocked = $node ? [$node->id, ...$this->descendants($node->id)] : [];
        // لا يصح تغيير نوع قائمة تحتها عناصر
        $hasChildren = $node && AssistantNode::where('parent_id', $node->id)->exists();

        $data = $request->validate([
            'label' => 'required|string|max:120',
            'kind' => ['required', Rule::in($hasChildren ? ['category'] : AssistantNode::KINDS)],
            'parent_id' => ['nullable', 'integer', Rule::exists('assistant_nodes', 'id')->where('kind', 'category'), Rule::notIn($blocked)],
            'body' => 'nullable|string|max:3000|required_if:kind,answer',
            'url' => ['nullable', 'string', 'max:255', 'required_if:kind,link', 'regex:/^(https?:\/\/|tel:|mailto:)/i'],
            'sort_order' => 'nullable|integer|min:0|max:100000',
            'is_active' => 'boolean',
        ], ['url.regex' => 'الرابط يبدأ بـ https:// أو tel: أو mailto:'], [
            'label' => 'العنوان', 'kind' => 'النوع', 'parent_id' => 'القائمة الأم', 'body' => 'الجواب', 'url' => 'الرابط',
        ]);

        $data['sort_order'] = $data['sort_order'] ?? 0;

        return $data;
    }

    private function descendants(int $id): array
    {
        $ids = [];
        $level = [$id];
        while ($level = AssistantNode::whereIn('parent_id', $level)->pluck('id')->diff($ids)->all()) {
            $ids = array_merge($ids, $level);
        }

        return $ids;
    }
}
